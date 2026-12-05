# BREAK EAT REWARDS
## Cahier des charges fonctionnel, UX/UI et technique
**Version :** 2.0 — 30 novembre 2026  
**Produit :** Break Eat  
**Module :** Break Eat Rewards  
**Statut :** Base de référence pour cadrage et développement — les décisions non arbitrées sont explicitement signalées  
**Destination :** Équipe produit / développement / Claude Code

---

# 0. Synthèse exécutive

Break Eat Rewards est le programme de fidélité intégré à l'application Break Eat. Il récompense exclusivement les achats de restauration et de boissons effectués au moyen du Click & Collect Break Eat dans les buvettes participantes d'un club.

Le programme ne doit pas devenir un programme de fidélité général du club. Les achats en caisse classique, la billetterie, la présence à un match, la boutique, le merchandising, les interactions avec les joueurs et les autres activités du club sont hors périmètre.

Le principe produit repose sur cinq éléments :

1. **Une monnaie de fidélité appelée « Éclairs »**, représentée par l'éclair Break Eat.
2. **Un portefeuille propre à chaque supporter et à chaque club**, commun aux buvettes participantes de ce club.
3. **Cinq niveaux de fidélité**, avec une progression indépendante du solde d'Éclairs.
4. **Un catalogue de récompenses F&B**, alimenté et validé par les buvettes participantes.
5. **Un programme personnalisable aux couleurs du club**, mais encadré par Break Eat afin de conserver une expérience cohérente et un moteur économique maîtrisé.

Les buvettes/exploitants ne sont pas des membres du programme de fidélité au sens consommateur. Leur participation est facultative et contractuelle : ils peuvent accepter de contribuer au financement du programme, selon le principe de référence de 1 % du chiffre d'affaires TTC Click & Collect éligible, et de fournir certaines récompenses. Une buvette non participante ne finance pas le programme et ne délivre pas de récompenses.

Break Eat fournit le moteur technique, le portefeuille, le calcul des Éclairs, la progression, les contrôles, le catalogue, les interfaces et le suivi financier. Le financement des récompenses n'est pas supporté par Break Eat par défaut.

## 0.1 Principes non négociables

- Le périmètre est strictement limité au Click & Collect F&B Break Eat.
- Les commandes Click & Collect restent séparées des ventes de caisse classique.
- Aucun Éclair n'est attribué sur une commande qui n'a pas été effectivement récupérée.
- Le paiement seul ne déclenche pas l'attribution.
- Le calcul porte sur le montant TTC réellement payé pour les produits F&B éligibles.
- Les frais de transaction Stripe ne réduisent pas le nombre d'Éclairs gagnés.
- Les Éclairs dépensables et la progression des niveaux sont deux compteurs distincts.
- Les portefeuilles sont isolés par club.
- Le portefeuille d'un club est utilisable dans toutes ses buvettes participantes, sous réserve de disponibilité de la récompense.
- Les exploitants adhèrent facultativement et acceptent explicitement les conditions financières et opérationnelles.
- Toute écriture de points ou financière doit être traçable et réconciliable.
- Les règles de financement doivent être vérifiées avant de publier une récompense ou une campagne.
- Le club personnalise l'univers visuel et éditorial, pas librement les paramètres économiques centraux du moteur.

---

# 1. Vision produit et objectifs

## 1.1 Objectif utilisateur

Donner au supporter une raison simple et tangible de recommander via Break Eat :

- il commande ses produits F&B en Click & Collect ;
- il récupère sa commande ;
- il gagne des Éclairs ;
- il progresse dans les cinq niveaux ;
- il choisit librement une récompense disponible lorsqu'il dispose du solde nécessaire ;
- il peut utiliser son portefeuille dans une autre buvette participante du même club.

La fidélité doit améliorer l'expérience Click & Collect et encourager la récurrence d'achat. Elle ne doit pas complexifier le parcours de commande ni retarder la remise des commandes.

## 1.2 Objectifs club

- Proposer un programme aux couleurs et à l'identité du club.
- Donner de la visibilité aux avantages F&B disponibles.
- Comprendre l'utilisation du programme et les récompenses les plus demandées.
- Piloter les cinq niveaux et les avantages autorisés.
- Disposer d'une vue consolidée du programme, sans modifier directement les écritures financières.

## 1.3 Objectifs exploitant / buvette

- Choisir librement d'adhérer ou non.
- Connaître précisément sa contribution et ses engagements.
- Choisir les produits F&B qu'il accepte de fournir en récompense.
- Définir les quantités, périodes et conditions de disponibilité.
- Valider les retraits réellement effectués.
- Consulter les contributions, récompenses remises et compensations qui le concernent.

## 1.4 Objectifs Break Eat

- Déployer un moteur Rewards réutilisable d'un club à l'autre.
- Garder le contrôle des règles économiques et de sécurité.
- Augmenter l'usage récurrent du Click & Collect.
- Garantir une traçabilité complète des Éclairs et des engagements financiers.
- Éviter la création de systèmes parallèles de commandes, de paiement ou de gestion de buvettes.

---

# 2. Périmètre et exclusions

## 2.1 Inclus

- Activation de Break Eat Rewards pour un club.
- Personnalisation guidée de l'identité du programme.
- Adhésion facultative des exploitants/buvettes.
- Portefeuille d'Éclairs par supporter et par club.
- Attribution automatique après récupération d'une commande Click & Collect éligible.
- Corrections en cas d'annulation ou de remboursement.
- Progression indépendante dans cinq niveaux.
- Catalogue de récompenses F&B partagé au niveau du club.
- Disponibilité et stock de récompenses par buvette.
- Échange d'Éclairs contre une récompense.
- Justificatif numérique de retrait.
- Validation de remise par le personnel de la buvette.
- Contribution de référence de 1 % du CA TTC Click & Collect éligible.
- Suivi analytique des contributions, engagements, remises et compensations.
- Campagnes de bonus Éclairs sous financement et plafonds explicites.
- Interfaces supporter, club, exploitant et administrateur Break Eat.
- Journal d'audit, sécurité, reporting et tests.

## 2.2 Exclus

Ne pas développer dans ce module :

- Points sur les ventes réalisées en caisse classique.
- Points sur la billetterie ou l'achat de places.
- Points sur la présence à un match ou le scan d'un billet.
- Récompenses de boutique officielle, textile ou merchandising.
- Avantages liés à des rencontres avec les joueurs.
- Défis généraux du club sans achat F&B Click & Collect.
- Parrainage général du club.
- Portefeuille transférable entre clubs.
- Attribution automatique d'Éclairs par Break Eat sans financement défini.
- Participation automatique de toutes les buvettes.
- Gestion du stock F&B courant ou des stocks de caisse : Rewards ne remplace pas le système opérationnel des buvettes.
- Remplacement du paiement Stripe ou du système de commande existant.

**Attention aux maquettes de concept :** certaines pistes visuelles exploratoires peuvent montrer des places de match, des produits boutique ou d'autres avantages. Ces éléments ne constituent pas une autorisation fonctionnelle. Le périmètre final validé reste exclusivement F&B Click & Collect.

---

# 3. Références visuelles et direction artistique

Cette section formalise les éléments visibles dans les trois références initiales et les pistes de design développées ensuite. Les images servent de références d'ambiance et de structure, pas de maquettes pixel-perfect à reproduire sans adaptation.

## 3.1 Référence 1 — Univers Break Eat / découverte des lieux

La première image présente :
- un fond orange vif dominant ;
- le logo Break Eat en haut de l'interface ;
- une barre de recherche de lieu, ville ou club ;
- des cartes de lieux proches ;
- des logos / blasons de clubs ;
- une zone de favoris ;
- une zone d'événements à ne pas manquer ;
- une interface mobile claire, avec fond blanc et éléments orange ;
- une mise en avant de la restauration avec des visuels alimentaires autour du téléphone.

**Conséquence pour Rewards :** l'accès au programme doit rester cohérent avec l'application Break Eat existante. Le club doit être identifié sans ambiguïté par son nom et son blason. Le programme s'inscrit dans l'expérience « Mon club » ou dans l'espace club déjà présent, sans créer une application distincte.

## 3.2 Référence 2 — Confirmation / retrait de commande

La deuxième image montre :
- un grand logo Break Eat avec l'éclair ;
- un état de commande prête ;
- le nom de la buvette ;
- un numéro de commande ;
- un bouton d'action pour signaler son arrivée ;
- une interface de confirmation très lisible ;
- une ambiance promotionnelle orange, avec produits F&B en décor.

**Conséquence pour Rewards :**
- le statut de récupération doit être la référence métier déclenchant les Éclairs ;
- l'écran de confirmation Rewards peut reprendre la logique d'un message simple, très lisible et immédiatement compréhensible ;
- ne pas confondre « commande prête » et « commande récupérée » : les Éclairs ne sont crédités qu'après la confirmation effective de retrait ;
- l'animation de gain ne doit pas masquer les informations essentielles de commande ou de retrait.

## 3.3 Référence 3 — Mes commandes

La troisième image présente un écran « Mes commandes » avec :
- filtres « Toutes », « En cours », « Récupérées » ;
- cartes de commande par buvette ;
- nom du lieu / de la buvette ;
- blason du club ;
- numéro de commande ;
- montant payé ;
- état de commande sous forme de badge ;
- heure de retrait et date ;
- lien vers le détail ;
- bouton « Voir le reçu » ;
- navigation basse avec « Lieux », « Mes commandes » et notifications, et un bouton central éclair.

**Conséquence pour Rewards :**
- les commandes et leur statut existants restent la source de vérité ;
- l'historique Rewards doit être cohérent avec l'historique de commandes ;
- une commande « récupérée » peut alimenter l'historique des gains ;
- les cartes Rewards peuvent réutiliser les principes de hiérarchie visuelle, de statuts lisibles, de cartes arrondies et de navigation existante ;
- ne pas ajouter un deuxième historique de commande parallèle.

## 3.4 Direction artistique générale

### Identité Break Eat
- Orange de marque : **#FF4D00**.
- Blanc pour les surfaces et textes contrastés.
- Noir / anthracite pour les textes et fonds de contraste.
- L'éclair est le symbole central de la monnaie Rewards.
- Le logo Break Eat reste identifiable dans toutes les déclinaisons club.

### Personnalisation club
Le programme doit prendre les couleurs et les signes distinctifs du club :
- blason ou logo officiel ;
- couleurs principales et secondaires ;
- nom du programme ;
- visuels des niveaux ;
- éléments graphiques de fond ;
- textes de présentation.

La personnalisation ne doit pas dégrader le contraste, la lisibilité ou la reconnaissance de Break Eat.

### Univers premium / sportif
Les pistes de design explorées pour le programme des Spartiates de Marseille montrent un univers sombre, premium et sportif :
- fond noir / bleu nuit ;
- accents orange Break Eat ;
- bleu du club pour les éléments d'identité Spartiates ;
- blason du club ;
- cartes de niveaux sous forme de badges / médailles ;
- progression visuelle horizontale ;
- cartes de récompenses avec photographie du produit ;
- boutons d'action très visibles ;
- mise en avant d'un bonus de match sous forme de campagne.

Cette direction est un exemple de déclinaison club, pas un thème imposé à tous les clubs. Chaque club doit pouvoir avoir son univers, dans un cadre de composants et de contrastes commun.

## 3.5 Typographie et composants

Les références ne permettent pas de figer avec certitude une police unique pour tous les écrans. Le développement doit :
- réutiliser en priorité les polices et composants déjà employés dans l'application Break Eat ;
- conserver une typographie sans-serif, nette, contemporaine et lisible sur mobile ;
- privilégier des titres courts et affirmés ;
- utiliser des chiffres bien visibles pour les soldes, seuils et gains ;
- réserver les effets décoratifs aux badges, animations et campagnes.

Composants recommandés :
- cartes à coins arrondis ;
- boutons primaires orange ou couleur de programme avec contraste conforme ;
- badges d'état sobres ;
- barres de progression ;
- icônes simples et cohérentes ;
- visuels de produits F&B ;
- modales de confirmation pour les opérations irréversibles ;
- états vides et états d'erreur explicites.

## 3.6 Animation de gain des Éclairs

L'utilisateur souhaite une animation marquante, satisfaisante, évoquant un impact électrique et une montée de compteur.

Animation recommandée :
1. déclenchement uniquement après confirmation backend du crédit ;
2. un ou plusieurs éclairs graphiques convergent vers le compteur ;
3. bref effet lumineux / particules électriques ;
4. compteur animé qui passe de l'ancien solde au nouveau solde ;
5. affichage du gain exact : « +XX Éclairs » ;
6. retour à l'écran avec le nouveau solde.

Règles :
- le gain est déterministe et connu ; aucune mécanique aléatoire ;
- ne pas imiter une machine à sous ou un tirage au sort ;
- pas de roue, jackpot, loot box ou récompense aléatoire ;
- animation courte, non bloquante et désactivable par préférence d'accessibilité si nécessaire ;
- respecter les performances des téléphones et les préférences de réduction des animations ;
- en cas de réseau lent, afficher un état d'attente et ne pas annoncer un crédit non confirmé.

Une animation spécifique peut être utilisée lors du passage à un nouveau niveau : badge qui s'illumine, progression qui se complète et message de déblocage.

## 3.7 Badges et visuels des cinq niveaux

Le nombre de niveaux est fixé à cinq. Le système graphique doit s'appuyer sur une bibliothèque de badges proposée par Break Eat.

Modèle recommandé :
- Break Eat fournit des packs de badges prêts à l'emploi ;
- le club sélectionne un pack cohérent avec son univers ;
- le club peut, si cette fonction est activée, importer cinq visuels personnalisés correspondant exactement aux cinq niveaux ;
- les fichiers importés sont contrôlés : format, dimensions, poids, lisibilité, droits d'utilisation et absence de contenu inapproprié ;
- les badges doivent rester reconnaissables en petit format.

Exemple de déclinaison pour les Spartiates :
1. Spartiate Bronze ;
2. Spartiate Argent ;
3. Spartiate Or ;
4. Spartiate Élite ;
5. Spartiate Légendaire.

Cet exemple est une piste de naming et de direction graphique, pas une nomenclature universelle définitivement validée. Un club peut choisir des noms thématiques dans les limites définies par Break Eat.

---

# 4. Terminologie produit

| Terme | Définition |
|---|---|
| Break Eat Rewards | Nom du module de fidélité |
| Éclair / Éclairs | Monnaie de fidélité dépensable |
| Portefeuille | Solde et historique d'Éclairs d'un supporter pour un club |
| Niveau | Rang de fidélité parmi cinq niveaux |
| Progression | Mesure d'activité d'achat utilisée pour atteindre un niveau |
| Récompense | Produit ou avantage F&B échangeable contre des Éclairs |
| Buvette participante | Buvette ayant accepté les conditions Rewards |
| Contribution | Montant financé par une buvette selon la formule contractuelle |
| Compensation | Montant dû à une buvette pour les récompenses qu'elle a remises |
| Campagne | Opération temporaire de bonus d'Éclairs, financée et plafonnée |

Le terme visible « Éclairs » remplace les anciennes appellations de travail « Points Rewards ». Dans la base de données, le développeur peut conserver des noms techniques neutres, mais l'interface supporter doit employer « Éclairs ».

---

# 5. Modèle de programme et structure multi-clubs

## 5.1 Un programme par club

Chaque club dispose de sa configuration Rewards :
- identité visuelle ;
- nom du programme ;
- cinq niveaux ;
- seuils et période de progression ;
- catalogue ;
- buvettes participantes ;
- campagnes actives ;
- règles de disponibilité des récompenses.

## 5.2 Un portefeuille par supporter et par club

Un supporter qui utilise Break Eat dans plusieurs clubs dispose d'un portefeuille distinct par club. Les Éclairs :
- ne sont pas transférables entre clubs ;
- ne peuvent pas être fusionnés ;
- ne peuvent pas être dépensés dans un club différent de celui où ils ont été gagnés.

## 5.3 Portefeuille partagé entre buvettes d'un club

Dans un même club, les Éclairs gagnés dans une buvette participante alimentent le même portefeuille. Le supporter peut les utiliser dans une autre buvette participante si :
- cette buvette adhère au programme ;
- la récompense y est disponible ;
- le stock est suffisant ;
- le financement et les conditions de compensation sont validés.

---

# 6. Monnaie de fidélité : les Éclairs

## 6.1 Barème de référence proposé

- **1 € TTC éligible payé = 10 Éclairs.**
- **1 000 Éclairs = 1 € de valeur interne de financement de référence.**

Ces deux paramètres constituent la proposition de référence discutée. Ils doivent être confirmés dans la configuration centrale avant lancement et ne doivent pas être considérés comme une conversion monétaire ou une valeur de remboursement en espèces pour le supporter.

Le club ne peut pas modifier librement le ratio d'acquisition ou la valeur interne de conversion.

## 6.2 Base de calcul des Éclairs

Le calcul porte sur le montant TTC effectivement payé par le client pour les produits F&B éligibles de sa commande Click & Collect.

Règles :
- les frais Stripe ne sont pas déduits de la base de calcul ;
- les frais de service, livraison ou frais non-F&B éventuels sont exclus ;
- les remises réduisent la base : les Éclairs sont calculés sur le montant réellement payé pour les produits ;
- la partie d'une commande réglée par une récompense ou par un avoir Rewards ne génère pas de nouveaux Éclairs ;
- les commandes gratuites ne génèrent pas d'Éclairs sur la partie gratuite ;
- une commande annulée avant retrait ne génère pas de crédit.

Le développeur doit identifier les champs réels du modèle de commande existant et présenter la formule exacte avant implémentation.

## 6.3 Moment du crédit

Événement déclencheur : récupération effective de la commande.

Ne déclenchent pas le crédit :
- création de commande ;
- paiement accepté ;
- commande en préparation ;
- commande prête ;
- notification « votre commande est prête ».

Le crédit ne peut intervenir qu'après l'événement métier de retrait effectif validé dans le système existant.

## 6.4 Arrondis

Une règle unique doit être appliquée côté serveur. Recommandation : calculer en centimes et convertir en nombre entier d'Éclairs avec une règle d'arrondi documentée. La règle finale reste à valider avant mise en production.

## 6.5 Éclairs dépensables et progression : deux compteurs séparés

Le système doit maintenir deux données distinctes :

**A. Solde d'Éclairs**
- augmente avec les achats éligibles et les bonus financés ;
- diminue lors d'un échange contre une récompense ;
- peut faire l'objet d'une correction après remboursement ;
- est affiché comme monnaie de fidélité disponible.

**B. Progression vers le niveau**
- calculée à partir de l'activité d'achat éligible ;
- ne diminue pas lorsqu'un supporter dépense ses Éclairs ;
- détermine l'accès aux cinq niveaux ;
- doit suivre les règles de période et de remboursement définies par le programme.

Ne jamais utiliser le solde d'Éclairs pour déterminer le niveau.

## 6.6 Expiration

La durée de validité des Éclairs n'a pas été définitivement arrêtée. Le moteur doit permettre de gérer une politique de validité configurable, mais aucune expiration ne doit être activée sans décision explicite, affichage préalable des conditions et information du supporter.

## 6.7 Remboursements et corrections

- Annulation avant récupération : aucun Éclair crédité.
- Remboursement total avant crédit : aucun crédit.
- Remboursement total après crédit : écriture de retrait correspondant au montant remboursé.
- Remboursement partiel : recalcul du montant éligible restant et écriture corrective.
- Si le supporter a déjà dépensé les Éclairs concernés, appliquer une politique de régularisation à valider (solde négatif, dette de points, blocage temporaire ou autre mécanisme).
- Ne jamais supprimer une écriture passée : créer une écriture corrective liée à la transaction d'origine.

---

# 7. Contribution et financement

## 7.1 Participation facultative des exploitants

Les exploitants/buvettes ne sont pas automatiquement inscrits. Chaque exploitant doit :
- recevoir les conditions du programme ;
- accepter explicitement la contribution et son assiette ;
- accepter les modalités de règlement ;
- définir les récompenses qu'il accepte de fournir ;
- valider les coûts, quantités et périodes de disponibilité ;
- pouvoir consulter les opérations qui le concernent.

La non-participation d'une buvette ne doit pas empêcher les autres buvettes du club d'utiliser Rewards.

## 7.2 Contribution de référence

Contribution envisagée : **1 % du chiffre d'affaires TTC Click & Collect éligible** réalisé par une buvette participante.

Cette contribution est une enveloppe de financement du programme. Elle ne constitue pas automatiquement une remise de 1 % reversée au supporter et ne doit pas être présentée comme telle.

## 7.3 Assiette à définir précisément

La définition contractuelle et comptable doit préciser :
- ventes F&B Click & Collect incluses ;
- commandes récupérées ou non ;
- annulations ;
- remboursements totaux et partiels ;
- remises commerciales ;
- commandes partiellement payées par une récompense ;
- frais non-F&B ;
- période de calcul ;
- date d'exigibilité de la contribution.

La proposition de travail est de retenir les ventes F&B Click & Collect effectivement récupérées, corrigées des remboursements, et d'exclure les frais non-F&B. La définition exacte doit être validée avant contractualisation.

## 7.4 Valeur interne des Éclairs

La référence de travail de 1 000 Éclairs = 1 € interne permet de rapprocher théoriquement le coût d'émission des Éclairs d'une contribution de 1 % lorsque 10 Éclairs sont émis par euro payé.

Cela ne signifie pas que :
- le supporter détient une créance en euros ;
- le supporter peut convertir ses Éclairs en argent ;
- chaque Éclair correspond à un eurocent remboursable ;
- la totalité de la contribution est automatiquement due à chaque buvette qui a fourni une récompense.

Le traitement juridique, comptable, TVA et contractuel doit être validé avec les conseils compétents.

## 7.5 Fonds commun et sous-comptabilité par buvette

Le supporter bénéficie d'un portefeuille commun au club, mais le système doit conserver une comptabilité analytique par buvette :
- contribution générée ;
- contribution encaissée ou due ;
- corrections ;
- récompenses fournies ;
- valeur de compensation convenue ;
- compensations dues ;
- compensations réglées ;
- solde et historique.

Le portefeuille partagé ne doit jamais faire disparaître la responsabilité financière de chaque exploitant.

## 7.6 Compensation des récompenses

Lorsqu'une buvette remet une récompense, le système enregistre :
- la récompense ;
- la buvette fournisseuse ;
- le supporter ;
- la date et l'heure ;
- le nombre d'Éclairs consommés ;
- le coût de compensation accepté ;
- l'identifiant du retrait ;
- l'opérateur ayant validé la remise.

La formule de compensation, le bénéficiaire du règlement et la fréquence de règlement restent à formaliser. Ne pas inventer de mécanisme de facturation ou de transfert de fonds sans validation.

## 7.7 Contrôles de financement

Avant activation d'une récompense ou d'une campagne :
- vérifier la contribution disponible ou le budget engagé ;
- vérifier le coût de compensation ;
- vérifier le stock et la période ;
- vérifier les plafonds ;
- bloquer les opérations non financées selon la règle retenue.

---

# 8. Catalogue de récompenses F&B

## 8.1 Catalogue commun au club

Le catalogue est partagé au niveau du club. Chaque récompense peut être disponible dans une ou plusieurs buvettes participantes.

Exemple de disponibilité :
- Boisson : buvettes A, B et C ;
- Sandwich : buvettes A et C ;
- Pizza : buvette B uniquement.

L'application doit toujours indiquer les lieux de retrait possibles.

## 8.2 Types de récompenses autorisés

Uniquement des produits ou offres de restauration et boissons fournis dans le cadre du Click & Collect :
- boisson ;
- snack ;
- sandwich ;
- panini ;
- menu ;
- pizza ;
- autre produit F&B validé.

Pas de billets, merchandising, vêtements, objets boutique ou expériences non alimentaires dans le catalogue Rewards.

## 8.3 Fiche récompense

Champs fonctionnels :
- nom ;
- description ;
- photo du produit ;
- catégorie ;
- nombre d'Éclairs requis ;
- buvette(s) fournisseuse(s) ;
- coût de compensation validé par buvette ;
- quantité disponible par buvette ;
- période de validité ;
- conditions de retrait ;
- délai d'utilisation ;
- statut ;
- date de création et dernière modification ;
- auteur et validateur.

États possibles :
- brouillon ;
- proposée ;
- en attente de validation buvette ;
- validée ;
- publiée ;
- suspendue ;
- épuisée ;
- expirée ;
- archivée.

## 8.4 Rôles dans la création du catalogue

- Le club peut proposer ou organiser le catalogue commun.
- La buvette doit approuver chaque produit qu'elle fournit.
- La buvette valide le coût de compensation, les quantités, la période et les conditions.
- Une récompense ne peut être activée pour une buvette sans validation explicite de celle-ci.
- Une modification substantielle doit repasser par validation.

## 8.5 Prix en Éclairs

Le club peut proposer un prix en Éclairs dans une fourchette autorisée, mais le système doit contrôler la cohérence financière. Break Eat garde le contrôle du ratio central, des limites et des règles de calcul.

Le développeur ne doit pas supposer que le club peut attribuer librement n'importe quel prix en Éclairs.

## 8.6 Échange d'une récompense

Parcours :
1. Le supporter ouvre Rewards.
2. Il consulte le catalogue et les récompenses disponibles.
3. Il sélectionne une récompense.
4. Il sélectionne une buvette où elle est disponible.
5. Le système vérifie le solde d'Éclairs.
6. Le système vérifie la disponibilité, les limites, la validité et le financement.
7. Une réservation atomique des Éclairs est réalisée.
8. Un justificatif de retrait unique est créé.
9. Le supporter se présente à la buvette sélectionnée.
10. Le personnel vérifie et valide le justificatif.
11. La remise est confirmée.
12. La réservation devient une dépense définitive d'Éclairs et la compensation est enregistrée.

## 8.7 Annulation / non-utilisation

À définir :
- durée de validité du justificatif ;
- possibilité d'annulation par le supporter ;
- libération automatique des Éclairs en cas d'expiration ;
- procédure si la buvette ne peut pas remettre le produit ;
- gestion des ruptures de stock ;
- traitement d'une récompense déjà réservée mais non retirée.

Une récompense non remise ne doit pas être considérée comme consommée. Les Éclairs doivent être libérés ou recrédités selon une procédure traçable.

---

# 9. Les cinq niveaux de fidélité

## 9.1 Nombre fixe

Le programme comprend exactement cinq niveaux. Les clubs ne peuvent pas ajouter ou supprimer des niveaux.

## 9.2 Noms et identité

Les noms de niveaux sont personnalisables dans un cadre guidé. Les noms provisoires génériques évoqués précédemment (Starter, Booster, Legend, Elite, Icon) ne sont pas validés comme nomenclature finale.

Exemple de thème Spartiates :
1. Spartiate Bronze ;
2. Spartiate Argent ;
3. Spartiate Or ;
4. Spartiate Élite ;
5. Spartiate Légendaire.

Le club peut choisir des noms propres à son identité, sous réserve de limites de longueur, de modération et de lisibilité.

## 9.3 Seuils

Les seuils sont configurables dans des bornes définies par Break Eat. Ils ne peuvent pas être arbitrairement modifiés pour rendre un niveau accessible sans financement ou cohérence produit.

Les seuils exacts n'ont pas encore été arrêtés. Ils doivent être simulés sur les historiques réels d'achats Click & Collect avant lancement.

## 9.4 Base de progression

La progression est basée sur l'activité d'achat F&B Click & Collect éligible, et non sur les Éclairs encore disponibles dans le portefeuille.

La règle précise (euros cumulés, nombre de commandes, ou combinaison) doit être confirmée. La proposition la plus cohérente avec le barème est une progression indexée sur le montant éligible cumulé, mais elle reste à valider.

## 9.5 Période de progression

Options encore ouvertes :
- saison sportive ;
- période glissante ;
- progression permanente sans remise à zéro.

Le choix doit tenir compte de la durée des saisons, du calendrier événementiel du club et de l'équité pour les supporters qui commencent en cours de saison.

## 9.6 Avantages liés aux niveaux

Avantages possibles, à condition d'être F&B, financés et encadrés :
- bonus d'Éclairs ;
- accès à certaines récompenses F&B ;
- offres sur un produit ;
- récompense F&B ponctuelle ;
- bonus temporaire ou priorité de disponibilité si elle est réellement opérable.

Aucun avantage non-F&B ne doit être ajouté au programme.

---

# 10. Bonus et campagnes

## 10.1 Principe

Les campagnes permettent de dynamiser les achats Click & Collect pendant une période déterminée. Elles ne doivent pas créer une émission d'Éclairs non financée.

## 10.2 Exemples évoqués

- Double Éclairs pendant une période de match.
- Bonus sur un produit ou une catégorie F&B sélectionnée.
- Bonus à partir d'un montant de commande.
- Campagne limitée à une ou plusieurs buvettes.
- Bonus spécial sur une période commerciale définie.

## 10.3 Paramètres d'une campagne

- nom et visuel ;
- club concerné ;
- date et heure de début / fin ;
- buvettes participantes ;
- produits ou catégories concernés ;
- conditions d'éligibilité ;
- nombre d'Éclairs bonus ou multiplicateur ;
- plafond par commande et par supporter ;
- budget maximal ;
- financeur ;
- règles de cumul ;
- règles de remboursement et d'annulation ;
- statut et historique.

## 10.4 Contrôles

- Pas de bonus sans financeur identifié.
- Pas de dépassement du budget.
- Pas de cumul non prévu.
- Pas de crédit avant récupération de la commande.
- Les bonus sont annulés ou corrigés en cas de remboursement selon une règle définie.
- Toutes les campagnes sont historisées.

---

# 11. Personnalisation club — Club Rewards Studio

## 11.1 Philosophie

Le club doit avoir le sentiment d'avoir son propre programme, mais Break Eat doit conserver une expérience homogène, une architecture commune et un contrôle de l'économie.

La personnalisation est guidée, pas totalement libre.

## 11.2 Paramètres personnalisables

Le club peut personnaliser :
- nom du programme ;
- logo / blason ;
- couleurs principales et secondaires ;
- textes de présentation ;
- visuels de couverture ;
- noms des cinq niveaux dans les limites autorisées ;
- pack de badges ;
- éventuellement cinq badges importés ;
- visuels et descriptions des récompenses ;
- campagnes autorisées ;
- seuils des niveaux dans les fourchettes définies ;
- catalogue proposé, sous validation des buvettes.

## 11.3 Paramètres contrôlés par Break Eat

- nombre de niveaux : cinq ;
- formule centrale d'acquisition des Éclairs ;
- valeur interne de référence ;
- règles de sécurité ;
- contraintes de financement ;
- bornes de prix des récompenses ;
- règles de calcul et d'arrondi ;
- règles d'idempotence ;
- règles d'annulation et de correction ;
- formats et limites des médias ;
- composants et exigences d'accessibilité.

## 11.4 Bibliothèque de badges

Break Eat fournit des collections de badges prêtes à l'emploi, par exemple :
- collection classique bronze / argent / or ;
- collection sportive ;
- collection gaming / progression ;
- collection premium ;
- collection personnalisable par club.

Le club sélectionne une collection et l'associe à ses cinq niveaux. L'import de visuels spécifiques est une option à encadrer et à modérer.

## 11.5 Workflow de publication

1. Création ou modification en brouillon.
2. Vérification automatique des champs et médias.
3. Simulation des seuils, prix et engagements financiers.
4. Validation des buvettes concernées si nécessaire.
5. Prévisualisation sur mobile.
6. Publication.
7. Conservation de la version précédente.
8. Journalisation de l'auteur, de la date et des changements.

Les modifications ne doivent pas réécrire rétroactivement les transactions déjà réalisées.

---

# 12. Parcours et écrans — application supporter

Les écrans ci-dessous doivent s'intégrer dans l'application Break Eat existante. Ne pas créer une application autonome.

## 12.1 Entrée « Mon club » / Rewards

L'utilisateur accède au programme depuis l'espace club ou l'entrée de navigation définie dans l'application existante.

Informations :
- nom du club ;
- blason ;
- nom du programme ;
- solde d'Éclairs ;
- badge du niveau actuel ;
- progression vers le niveau suivant ;
- accès au catalogue ;
- accès à l'historique.

## 12.2 Écran d'accueil Rewards

Hiérarchie recommandée :
1. identité du club ;
2. solde d'Éclairs mis en évidence ;
3. animation ou icône éclair ;
4. carte du niveau actuel ;
5. barre de progression ;
6. appel à consulter les récompenses ;
7. récompenses mises en avant ;
8. campagne active, si applicable.

Le solde et le niveau doivent être visuellement distincts. L'interface ne doit jamais laisser penser que les Éclairs dépensés font baisser le niveau.

## 12.3 Carte du portefeuille

Afficher :
- solde disponible ;
- Éclairs éventuellement réservés ;
- derniers gains ;
- dernières dépenses ;
- lien vers l'historique complet.

Ne pas afficher une valeur en euros comme si les Éclairs étaient convertibles en espèces. La valeur interne de financement est réservée à l'administration et à la comptabilité.

## 12.4 Carte du niveau

Afficher :
- nom du niveau ;
- badge ;
- progression actuelle ;
- seuil suivant ;
- avantage(s) F&B associé(s), si défini(s) ;
- période de progression.

## 12.5 Catalogue

Filtres possibles :
- toutes les récompenses ;
- boissons ;
- snacks ;
- sandwichs / menus ;
- autres produits F&B ;
- disponibles dans une buvette choisie.

Chaque carte présente :
- photo du produit ;
- nom ;
- coût en Éclairs ;
- buvettes où la récompense est disponible ;
- statut disponible / bientôt disponible / épuisée ;
- bouton pour voir le détail.

## 12.6 Détail récompense

Afficher :
- photo ;
- nom et description ;
- prix en Éclairs ;
- buvettes de retrait possibles ;
- quantité ou disponibilité si communicable ;
- conditions ;
- durée de validité ;
- bouton « Échanger mes Éclairs ».

Si le solde est insuffisant, afficher le solde actuel et le nombre d'Éclairs manquants sans ambiguïté.

## 12.7 Sélection de la buvette

Le supporter choisit parmi les buvettes participantes où la récompense est validée et disponible. Ne pas proposer une buvette non participante.

## 12.8 Confirmation d'échange

Avant confirmation, afficher :
- récompense choisie ;
- buvette de retrait ;
- nombre d'Éclairs qui sera réservé ;
- solde restant estimé ;
- date limite / conditions ;
- action de confirmation.

L'échange doit être confirmé explicitement.

## 12.9 Justificatif de retrait

Afficher :
- récompense ;
- buvette sélectionnée ;
- code ou QR code à usage unique ;
- état : à retirer, utilisé, expiré, annulé ;
- date limite ;
- instructions de retrait.

Le justificatif ne doit pas être réutilisable. Une capture d'écran ne doit pas permettre un double retrait.

## 12.10 Historique Rewards

Séparer clairement :
- Éclairs gagnés ;
- bonus ;
- Éclairs dépensés ;
- corrections / remboursements ;
- récompenses réservées ;
- récompenses retirées ;
- récompenses annulées ou expirées.

Chaque ligne présente date, motif, quantité d'Éclairs et référence liée à la commande ou à la récompense.

## 12.11 Confirmation de gain

Après crédit backend confirmé :
- afficher « +XX Éclairs » ;
- jouer l'animation électrique ;
- mettre à jour le solde ;
- signaler le niveau si la commande déclenche un passage de palier.

Ne jamais déclencher l'animation de succès avant la confirmation réelle du serveur.

---

# 13. Parcours et écrans — buvette / exploitant

## 13.1 Présentation et adhésion

Présenter clairement :
- fonctionnement de Rewards ;
- taux de contribution de référence ;
- assiette proposée ;
- conditions de règlement ;
- responsabilité sur les produits offerts ;
- modalités de retrait et de validation ;
- procédure de sortie du programme.

L'adhésion nécessite une action explicite et horodatée.

## 13.2 Paramétrage des récompenses fournies

L'exploitant peut :
- accepter ou refuser une récompense proposée ;
- sélectionner les produits qu'il fournit ;
- valider le coût de compensation ;
- définir les quantités ;
- définir les dates et horaires de disponibilité ;
- suspendre une récompense selon les conditions prévues.

## 13.3 Validation du retrait

Interface rapide, adaptée à un environnement de buvette :
- scanner le QR code ou saisir le code ;
- afficher immédiatement le produit et l'état ;
- vérifier que le retrait est destiné à cette buvette ;
- bouton de validation de remise ;
- confirmation et historisation.

Le personnel ne doit pas avoir accès aux données financières globales ni pouvoir modifier les Éclairs d'un supporter.

## 13.4 Tableau de bord exploitant

Afficher :
- CA TTC Click & Collect éligible ;
- contribution calculée ;
- contributions dues / réglées ;
- récompenses remises ;
- coût de compensation ;
- compensations dues / réglées ;
- historique et anomalies.

L'exploitant ne voit que ses données, sauf rôle global explicitement autorisé.

---

# 14. Parcours et écrans — club

## 14.1 Vue d'ensemble

- état du programme ;
- nombre de supporters inscrits ;
- supporters actifs ;
- répartition des niveaux ;
- Éclairs émis et dépensés ;
- récompenses les plus demandées ;
- buvettes participantes ;
- campagnes en cours ;
- alertes de configuration ou de financement.

## 14.2 Studio de personnalisation

Sections :
- identité et nom du programme ;
- logo et couleurs ;
- textes ;
- badges ;
- cinq niveaux ;
- seuils et période ;
- catalogue ;
- campagnes ;
- prévisualisation.

## 14.3 Gestion du catalogue

Le club peut organiser et proposer des récompenses. Il ne peut pas engager une buvette sans son approbation.

## 14.4 Reporting club

Le club accède aux indicateurs consolidés du programme. Les données détaillées d'un exploitant doivent être restreintes selon les accords et les rôles définis.

---

# 15. Administration Break Eat

Fonctions de supervision :
- activation / suspension d'un programme ;
- gestion des clubs et versions de configuration ;
- règles centrales d'acquisition des Éclairs ;
- bornes des niveaux ;
- contrôle des prix en Éclairs ;
- adhésions exploitants ;
- budgets et engagements ;
- audit du journal des Éclairs ;
- audit des récompenses ;
- rapprochement financier ;
- détection des anomalies ;
- suspension d'une campagne ou récompense ;
- export des données ;
- gestion des réclamations.

Les opérations sensibles nécessitent des permissions dédiées et une traçabilité.

---

# 16. Rôles et permissions

| Rôle | Droits principaux | Restrictions |
|---|---|---|
| Break Eat Admin | Configuration centrale, supervision globale, audit, suspension, rapprochement | Actions sensibles journalisées |
| Club Admin | Personnalisation, gestion du programme, catalogue proposé, campagnes autorisées, statistiques | Ne modifie pas les écritures financières ni les soldes |
| Exploitant Admin | Adhésion, produits, coûts, stocks Rewards, périodes, consultation de ses données | Ne modifie pas les règles centrales |
| Staff Buvette | Vérification et validation des retraits | Aucun accès aux finances globales |
| Supporter | Consulter portefeuille, progression, catalogue, historique, échanger | Pas de transfert interclub ni conversion en espèces |

Toutes les permissions doivent être contrôlées côté serveur. Le masquage d'un bouton dans l'interface ne constitue pas une protection.

---

# 17. Règles métier détaillées et cas limites

## 17.1 Commandes

- Une commande ne peut générer qu'un crédit d'Éclairs initial.
- Un événement de retrait reçu plusieurs fois ne doit pas doubler le crédit.
- Une commande payée mais non récupérée ne donne pas d'Éclairs.
- Une commande récupérée partiellement doit suivre une règle explicite : aucun crédit avant récupération complète, ou crédit au prorata si le système métier sait identifier les lignes réellement remises. À arbitrer.
- Les commandes de caisse classique ne sont jamais éligibles.

## 17.2 Remboursements

- Toute correction est reliée à la commande et à l'écriture d'origine.
- Le calcul doit être effectué sur les lignes F&B effectivement remboursées.
- Les frais Stripe n'entrent pas dans la formule des Éclairs.
- Le comportement si le solde devient insuffisant doit être défini avant lancement.

## 17.3 Échanges

- Vérification atomique du solde.
- Une réservation ne peut être créée si le solde disponible est insuffisant.
- Une réservation temporaire ne doit pas permettre de dépenser deux fois les mêmes Éclairs.
- Un QR/code utilisé ne peut pas être validé une deuxième fois.
- Une buvette ne peut valider que ses propres retraits.
- Une récompense suspendue ne peut plus être échangée.
- Une rupture de stock doit empêcher les nouvelles réservations.

## 17.4 Sécurité et fraude

- Détection des doubles événements.
- Limitation des tentatives de validation de codes.
- Codes non prédictibles et à usage unique.
- Traçabilité de l'opérateur.
- Journal append-only.
- Contrôles d'accès par club et buvette.
- Protection contre les requêtes concurrentes.
- Historisation des changements de prix, de seuils et de conditions.

---

# 18. Modèle de données cible — proposition

Le schéma ci-dessous est une proposition de conception. Il doit être adapté après audit du schéma Supabase existant. Ne pas créer des entités en double si les tables correspondantes existent déjà.

Tables / domaines proposés :

- `rewards_programs` : un programme par club.
- `rewards_program_versions` : versions publiées de la configuration.
- `rewards_vendor_participation` : adhésion d'une buvette / exploitant.
- `rewards_wallets` : portefeuille supporter + club.
- `rewards_ledger` : journal des crédits, débits, bonus et corrections d'Éclairs.
- `rewards_progress` : progression indépendante vers le niveau.
- `rewards_tiers` : les cinq niveaux et leurs seuils.
- `rewards_badge_packs` : bibliothèque de badges Break Eat.
- `rewards_catalog_items` : catalogue partagé du club.
- `rewards_vendor_availability` : disponibilité / stock par buvette.
- `rewards_redemptions` : échange et réservation.
- `rewards_redemption_events` : événements de validation, remise, annulation et expiration.
- `rewards_funding_ledger` : contributions, ajustements et engagements.
- `rewards_compensations` : coûts dus aux buvettes.
- `rewards_settlements` : rapprochements et règlements.
- `rewards_campaigns` : campagnes de bonus.
- `rewards_audit_logs` : actions sensibles.

## 18.1 Principes de données

- Identifiants réels de club, buvette, exploitant, supporter et commande.
- Montants financiers stockés en centimes entiers avec devise.
- Éclairs stockés en entiers.
- Horodatages cohérents et fuseaux horaires maîtrisés.
- Clés d'idempotence sur les événements de commande et de paiement.
- Référence à la commande d'origine pour chaque gain.
- Référence à l'échange pour chaque dépense.
- Journal append-only : pas de modification silencieuse des écritures.
- Versions immuables des règles publiées.
- Isolation des données par club.
- RLS Supabase sur toutes les tables concernées.
- Calculs et validations sensibles exclusivement côté serveur.

## 18.2 Soldes

Le solde ne doit pas être la seule source de vérité. Il doit être calculable à partir du journal. Un solde matérialisé peut être conservé pour la performance, à condition d'être réconciliable.

## 18.3 Fonctions backend attendues

Noms indicatifs à adapter au projet :
- `calculate_eligible_rewards_amount(order_id)`
- `credit_rewards_for_collected_order(order_id, idempotency_key)`
- `reverse_rewards_for_refund(refund_id, idempotency_key)`
- `calculate_tier_progress(user_id, club_id)`
- `reserve_rewards_for_redemption(user_id, reward_id, vendor_id)`
- `validate_rewards_redemption(redemption_id, staff_id, code)`
- `cancel_rewards_redemption(redemption_id, reason)`
- `calculate_vendor_contribution(vendor_id, period)`
- `record_rewards_compensation(redemption_id)`
- `publish_rewards_program_version(program_id, version_id)`

Ces fonctions sont des intentions d'architecture, pas des noms à imposer sans audit.

---

# 19. Intégration dans l'architecture Break Eat

Stack connue :
- application mobile : React Native + Expo ;
- backend / base : Supabase + PostgreSQL ;
- dashboard web : Next.js.

## 19.1 Audit préalable obligatoire

Claude Code doit commencer par identifier :
- tables des clubs ;
- tables des buvettes et exploitants ;
- tables utilisateurs / supporters ;
- tables de commandes ;
- lignes de commande et produits ;
- montants TTC et remises ;
- paiement et remboursement Stripe ;
- statuts de préparation, commande prête et commande récupérée ;
- événements déclenchés lors du retrait ;
- système de rôles et politiques RLS ;
- écrans et composants de navigation existants.

## 19.2 Ne pas dupliquer l'existant

- Ne pas recréer les clubs.
- Ne pas recréer les buvettes.
- Ne pas créer un deuxième système de commande.
- Ne pas créer un deuxième système de paiement.
- Ne pas mélanger ventes de caisse classique et Click & Collect.
- Ne pas modifier le parcours de paiement sans nécessité démontrée.

## 19.3 Traitement événementiel

Le moteur Rewards doit écouter un événement fiable de récupération effective. Le nom de l'événement et son déclencheur doivent être déterminés par l'audit du projet.

Le traitement doit être transactionnel et idempotent. Les événements Stripe ne remplacent pas la preuve métier de retrait.

## 19.4 Sécurité

- RLS par club, rôle et buvette.
- Vérification serveur de chaque action.
- Secrets uniquement côté serveur.
- Transactions SQL pour les réservations et écritures.
- Contrôle de concurrence.
- Journal d'audit.
- Tests d'isolation entre clubs.

---

# 20. Indicateurs et reporting

## 20.1 Supporter

- Éclairs gagnés ;
- Éclairs dépensés ;
- solde ;
- progression et niveau ;
- récompenses obtenues ;
- historique des opérations.

## 20.2 Club

- supporters inscrits ;
- supporters actifs ;
- commandes Click & Collect éligibles des membres ;
- Éclairs émis / dépensés ;
- répartition des niveaux ;
- récompenses les plus consultées et utilisées ;
- taux de conversion du catalogue ;
- campagnes et résultats ;
- buvettes participantes.

## 20.3 Exploitant

- CA TTC Click & Collect éligible ;
- contribution calculée ;
- contribution due / réglée ;
- récompenses remises ;
- coût de compensation ;
- compensations dues / réglées ;
- stock Rewards ;
- incidents et annulations.

## 20.4 Break Eat

- programmes actifs ;
- clubs et buvettes participants ;
- volume d'Éclairs émis / dépensés ;
- engagements financiers ;
- récompenses en attente ;
- écarts de rapprochement ;
- taux d'adoption ;
- anomalies techniques et opérationnelles.

Chaque indicateur doit afficher sa période, son assiette, sa devise et sa source.

---

# 21. Notifications

Notifications utiles :
- confirmation de gain d'Éclairs après retrait ;
- passage à un niveau supérieur ;
- récompense bientôt expirée, si une expiration est retenue ;
- récompense réservée ;
- rappel de retrait ;
- récompense retirée ;
- annulation ou correction ;
- campagne disponible, si l'utilisateur accepte les notifications.

Principes :
- ne pas envoyer de notifications répétitives ou promotionnelles excessives ;
- respecter les préférences de l'utilisateur ;
- ne jamais notifier un gain avant confirmation backend ;
- les notifications de service doivent être distinguées des communications marketing.

---

# 22. Accessibilité, performance et qualité UX

- Interface utilisable sur les tailles d'écran prises en charge par Break Eat.
- Contraste lisible avec les couleurs du club.
- Taille de cible tactile adaptée.
- État de chargement explicite.
- États vides compréhensibles.
- Messages d'erreur orientés action.
- Animation non bloquante et compatible avec la réduction des animations.
- Pas de dépendance à une connexion parfaite pour comprendre le statut d'une opération ; en revanche, validation et crédit doivent être confirmés par le serveur.
- Le justificatif de retrait doit rester lisible dans un environnement lumineux et fréquenté.
- L'écran de validation buvette doit être rapide et limiter les manipulations.

---

# 23. Tests d'acceptation

## 23.1 Acquisition

1. Une commande Click & Collect récupérée génère le nombre d'Éclairs attendu.
2. Une commande payée mais non récupérée ne génère aucun Éclair.
3. Une commande classique de caisse ne génère aucun Éclair.
4. Un événement de récupération reçu deux fois ne crédite qu'une fois.
5. Les frais Stripe ne réduisent pas le calcul des Éclairs.
6. Les frais non-F&B sont exclus.
7. Les remises réduisent la base de calcul.
8. La partie payée par une récompense ne génère pas de nouveaux Éclairs.

## 23.2 Remboursements

9. Une commande annulée avant retrait ne crédite rien.
10. Un remboursement total après crédit génère une écriture corrective.
11. Un remboursement partiel recalcule la base éligible.
12. Les corrections sont liées à la commande et à l'écriture initiale.
13. La politique de solde insuffisant après remboursement est appliquée et auditée.

## 23.3 Portefeuille et niveaux

14. Le portefeuille est distinct pour chaque club.
15. Les Éclairs ne peuvent pas être transférés entre clubs.
16. Les Éclairs gagnés dans une buvette participante sont utilisables dans une autre buvette participante du même club.
17. Les Éclairs dépensés ne font pas baisser le niveau.
18. Les niveaux sont toujours au nombre de cinq.
19. Les seuils publiés sont versionnés et ne réécrivent pas l'historique.

## 23.4 Catalogue et retrait

20. Une buvette non participante ne peut pas fournir de récompense.
21. Une récompense n'est publiée dans une buvette qu'après validation de cette buvette.
22. Une récompense épuisée ou suspendue ne peut pas être réservée.
23. Deux échanges simultanés ne peuvent pas dépenser le même solde.
24. Un justificatif ne peut être validé qu'une fois.
25. Une buvette ne peut valider que les retraits qui lui sont destinés.
26. Une récompense non remise suit la procédure d'annulation / restitution des Éclairs.
27. La compensation est créée uniquement après remise confirmée.

## 23.5 Finance et sécurité

28. La contribution est calculée selon l'assiette publiée.
29. Les contributions et compensations sont traçables par buvette.
30. Les données d'un club ne sont pas accessibles à un autre.
31. Un club ne peut pas modifier les paramètres centraux.
32. Un exploitant ne voit que ses données.
33. Un staff ne peut pas modifier les soldes.
34. Toute opération sensible est journalisée.
35. Une campagne non financée ne peut pas être publiée.

---

# 24. Phasage de développement recommandé

## Phase 0 — Audit et cadrage technique
- Cartographie du schéma existant.
- Audit des statuts de commande et du retrait.
- Audit des remboursements.
- Vérification des champs TTC, remises et frais.
- Audit des rôles et RLS.
- Validation du modèle financier et des règles contractuelles.
- Présentation du plan d'intégration et des migrations.

**Livrable :** rapport d'audit, schéma cible, plan de migration et plan de tests.

## Phase 1 — Moteur de fidélité
- Programme par club.
- Adhésion buvette.
- Portefeuilles.
- Journal des Éclairs.
- Crédit après récupération.
- Corrections de remboursement.
- Progression de niveau.

**Livrable :** moteur sécurisé et testable.

## Phase 2 — Catalogue et retrait
- Catalogue partagé.
- Disponibilité par buvette.
- Validation des produits et coûts.
- Réservation d'Éclairs.
- QR / code unique.
- Validation de remise.
- Compensation.

**Livrable :** échange complet d'une récompense F&B.

## Phase 3 — Expérience supporter et design
- Accueil Rewards.
- Solde et niveau.
- Catalogue mobile.
- Détail et échange.
- Justificatif.
- Historique.
- Animation de gain.
- Déblocage de niveau.

**Livrable :** expérience mobile complète.

## Phase 4 — Studio club et outils exploitant
- Personnalisation.
- Cinq niveaux.
- Bibliothèque de badges.
- Validation des buvettes.
- Gestion des disponibilités.
- Tableaux de bord.

**Livrable :** gestion autonome dans un cadre contrôlé.

## Phase 5 — Financement et reporting
- Contribution de référence 1 %.
- Sous-comptabilité par buvette.
- Compensations.
- Rapprochements.
- Exports et reporting.

**Livrable :** suivi financier réconciliable.

## Phase 6 — Campagnes et optimisation
- Bonus Éclairs.
- Campagnes match.
- Bonus produits / seuils de commande.
- Budgets et plafonds.
- Analyse des usages.

**Livrable :** outils d'animation commerciale.

---

# 25. Décisions acquises, propositions et arbitrages restants

## 25.1 Décisions acquises

- Le module est réservé aux achats F&B Click & Collect Break Eat.
- Les caisses classiques et Click & Collect restent distinctes.
- Les ventes de caisse classique ne donnent pas d'Éclairs.
- Les buvettes/exploitants adhèrent facultativement et sous conditions.
- La contribution de référence discutée est de 1 % du CA TTC Click & Collect éligible.
- Le portefeuille est commun aux buvettes participantes d'un même club.
- Les portefeuilles sont séparés entre clubs.
- Le catalogue est commun au club, mais la disponibilité est gérée par buvette.
- Les récompenses sont exclusivement F&B.
- Les buvettes valident les produits qu'elles fournissent et les conditions associées.
- Le nombre de niveaux est fixé à cinq.
- La personnalisation club est guidée.
- Les badges doivent pouvoir être choisis dans des collections Break Eat ; l'import de cinq visuels propres au club est une possibilité à encadrer.
- La monnaie visible est appelée « Éclairs » et représentée par l'éclair.
- L'animation de gain doit être visuellement marquante, mais le gain reste déterministe.
- Le solde d'Éclairs et la progression de niveau sont distincts.
- Les Éclairs sont crédités après récupération effective.
- Les frais Stripe ne réduisent pas le nombre d'Éclairs calculés.
- Les remboursements doivent entraîner des écritures correctives.
- Break Eat contrôle le moteur et les paramètres économiques centraux.

## 25.2 Paramètres de référence proposés, à confirmer

- 1 € TTC éligible payé = 10 Éclairs.
- 1 000 Éclairs = 1 € de valeur interne de financement de référence.
- Contribution buvette : 1 % du CA TTC Click & Collect éligible.
- Thème Spartiates : Bronze, Argent, Or, Élite, Légendaire.
- Animation électrique avec compteur qui s'incrémente.

## 25.3 Arbitrages indispensables avant lancement

1. Noms définitifs des cinq niveaux pour le programme générique et possibilité de personnalisation.
2. Seuils exacts des cinq niveaux.
3. Base exacte de progression : euros éligibles, nombre de commandes ou combinaison.
4. Période de progression : saison, période glissante ou permanente.
5. Règle d'arrondi des Éclairs.
6. Durée de validité des Éclairs.
7. Politique si un remboursement intervient après dépense des Éclairs.
8. Politique de retrait partiel d'une commande.
9. Durée de réservation d'une récompense et expiration du justificatif.
10. Procédure si la buvette ne peut pas remettre une récompense.
11. Assiette contractuelle exacte du 1 %.
12. Fréquence et méthode de règlement des contributions.
13. Formule et bénéficiaire de la compensation des récompenses.
14. Règles de financement des bonus et campagnes.
15. Prix en Éclairs et limites autorisées pour les récompenses.
16. Conditions de sortie d'une buvette du programme.
17. Rôles habilités à valider les retraits, corrections et opérations financières.

Les sujets comptables, fiscaux, TVA, contractuels et juridiques doivent être validés avec les professionnels compétents avant la mise en production.

---

# 26. Instructions impératives pour Claude Code

## 26.1 Avant toute modification

1. Lire ce cahier des charges en entier.
2. Auditer le dépôt et l'architecture actuelle.
3. Identifier les composants mobile et dashboard existants.
4. Identifier les tables et fonctions de commandes, paiements, remboursements et statuts de retrait.
5. Identifier les rôles et politiques RLS.
6. Présenter les constats et les dépendances.
7. Proposer le schéma cible, les migrations et les fonctions serveur.
8. Proposer le découpage en tickets / phases.
9. Présenter les risques de régression.
10. Attendre validation du plan avant les migrations structurelles ou les changements sensibles.

## 26.2 Règles de développement

- Réutiliser les entités existantes.
- Ne pas dupliquer les commandes, les paiements, les clubs ou les buvettes.
- Ne pas mélanger les commandes Click & Collect et les ventes de caisse classique.
- Ne pas créditer à la commande payée ou prête : attendre la récupération.
- Ne pas déduire les frais Stripe du calcul des Éclairs.
- Ne pas créer de récompense non F&B.
- Ne pas autoriser les buvettes non participantes à délivrer des récompenses.
- Ne pas autoriser les clubs à modifier les règles financières centrales.
- Ne pas modifier un solde directement sans journal.
- Ne pas créer de campagne non financée.
- Ne pas activer de règle encore marquée « à arbitrer » sans validation.
- Ne pas considérer les maquettes de concept comme des spécifications fonctionnelles lorsqu'elles contredisent le périmètre validé.
- Ne pas déployer en production sans tests d'idempotence, de concurrence, de remboursement, de RLS et de rapprochement.

## 26.3 Livrables attendus du développeur

- Audit de l'existant.
- Proposition d'architecture.
- Schéma de données et migrations.
- Fonctions backend sécurisées.
- Politiques RLS.
- Interfaces supporter.
- Interfaces club.
- Interfaces exploitant.
- Interface d'administration Break Eat.
- Tests unitaires et d'intégration.
- Scénarios de recette.
- Documentation des règles métier.
- Procédure de déploiement et de retour arrière.

---

# 27. Conclusion

Break Eat Rewards doit être conçu comme une extension native du Click & Collect Break Eat, et non comme un programme de fidélité général du club.

Le club apporte son identité et anime son programme. Les exploitants choisissent d'y participer, financent selon les conditions convenues et fournissent les récompenses qu'ils ont validées. Break Eat conserve la maîtrise du moteur, de la monnaie Éclairs, des contrôles et de la traçabilité.

L'expérience supporter doit être immédiate : commander, récupérer, gagner des Éclairs, progresser, puis choisir une récompense F&B dans une buvette participante. Le design doit être premium, sportif, très lisible et fidèle à l'identité de chaque club, tout en conservant la signature Break Eat et l'éclair comme symbole central.

**Objectif final :** un module multi-clubs, personnalisable, sécurisé, financièrement traçable et parfaitement intégré au Click & Collect existant, sans perturber le fonctionnement actuel de Break Eat.


---

# 28. Architecture distribuée Break Eat / Flex — intégration du programme Rewards

## 28.1 Principe d'architecture

Break Eat est l'application qui porte les comptes supporters et qui doit héberger et piloter le programme de fidélité Break Eat Rewards.

Flex conserve son rôle opérationnel dans le traitement des paiements et l'orchestration des commandes. Il transmet à Break Eat les informations nécessaires au suivi des commandes et au fonctionnement de Rewards.

**Break Eat est le système propriétaire de la fidélité. Flex est une source d'événements opérationnels et financiers.**

En conséquence :
- le portefeuille d'Éclairs est géré dans Break Eat ;
- les règles d'acquisition des Éclairs sont gérées dans Break Eat ;
- les cinq niveaux et leur progression sont gérés dans Break Eat ;
- le catalogue et les échanges de récompenses sont gérés dans Break Eat ;
- l'historique Rewards et les écritures de fidélité sont conservés dans Break Eat ;
- Flex ne doit pas héberger un deuxième portefeuille ;
- Flex ne doit pas calculer, créditer, débiter ou modifier directement le solde d'Éclairs ;
- Flex ne doit pas devenir le propriétaire du programme de fidélité.

Cette séparation doit permettre de faire évoluer ou remplacer Flex sans devoir reconstruire le programme Rewards.

## 28.2 Répartition des responsabilités

### Break Eat — application et système propriétaire de Rewards

Break Eat prend en charge :
- les comptes et profils des supporters ;
- l'identification du supporter connecté ;
- le portefeuille d'Éclairs par supporter et par club ;
- le calcul et l'attribution des Éclairs ;
- la progression dans les cinq niveaux ;
- le catalogue des récompenses F&B ;
- les échanges d'Éclairs ;
- les justificatifs et codes de retrait ;
- l'historique des gains, dépenses et corrections ;
- la personnalisation du programme par club ;
- les tableaux de bord Rewards ;
- la gestion des adhésions et de la participation des buvettes ;
- le journal de fidélité et la traçabilité financière associée.

### Flex — paiement et orchestration opérationnelle

Flex conserve la responsabilité des fonctions qui lui appartiennent déjà dans l'architecture :
- gestion du paiement ;
- orchestration et suivi opérationnel des commandes ;
- transmission des commandes à Break Eat ;
- transmission des changements de statut de commande ;
- transmission des informations de remboursement ;
- transmission des informations nécessaires à la réconciliation opérationnelle et financière.

Flex transmet des données et événements à Break Eat, mais ne prend aucune décision de fidélité et ne modifie aucun portefeuille Rewards.

## 28.3 Flux fonctionnel cible

1. Le supporter passe une commande Click & Collect dans l'application Break Eat avec son compte Break Eat habituel.
2. Flex gère le paiement et l'orchestration de la commande selon l'architecture existante.
3. Flex transmet à Break Eat les informations de commande et les changements de statut nécessaires.
4. Break Eat enregistre ou met à jour la commande dans son système.
5. La commande est préparée puis remise au supporter.
6. Le système qui constate réellement la récupération effective transmet à Break Eat une confirmation fiable de retrait.
7. Break Eat vérifie l'éligibilité de la commande, calcule la base TTC éligible et crédite les Éclairs dans le portefeuille du supporter.
8. Break Eat met à jour l'historique et, si nécessaire, la progression vers le niveau suivant.
9. L'application Break Eat affiche le gain et déclenche l'animation d'Éclairs uniquement après confirmation du crédit par le backend Break Eat.

Le paiement accepté, la commande en préparation ou la commande prête ne déclenchent pas le crédit. Seule la récupération effective déclenche l'attribution.

Si la récupération effective est déjà enregistrée directement dans Break Eat, cet événement interne doit être utilisé. Il ne faut pas créer un détour inutile par Flex.

## 28.4 Données que Flex doit faire remonter à Break Eat

Les données suivantes sont nécessaires pour permettre à Break Eat de traiter Rewards correctement. Elles doivent être transmises par une API sécurisée, un webhook ou le mécanisme d'intégration déjà utilisé par le projet, après audit de l'existant.

| Donnée à transmettre | Utilité dans Break Eat Rewards |
|---|---|
| Identifiant unique de commande | Identifier la commande et empêcher un double crédit |
| Identifiant du supporter Break Eat | Associer la commande au bon portefeuille de fidélité |
| Identifiant du club | Affecter les Éclairs au programme du bon club et isoler les portefeuilles |
| Identifiant de la buvette | Identifier la buvette concernée et calculer sa contribution |
| Détail des lignes de commande | Identifier les produits F&B éligibles et exclure les éléments non éligibles |
| Identifiants des produits | Faire correspondre les lignes aux produits et catégories du catalogue Break Eat |
| Quantités | Calculer correctement les montants éligibles et traiter les remises ou remboursements par ligne |
| Prix unitaires et montants TTC des lignes | Déterminer le montant TTC des produits F&B éligibles |
| Remises et promotions appliquées | Calculer les Éclairs sur le montant réellement payé |
| Montant total payé | Contrôler le montant effectivement réglé |
| Répartition du paiement, si plusieurs moyens sont utilisés | Distinguer la partie réellement payée par le supporter de la partie couverte par une récompense ou un avoir Rewards |
| Frais non-F&B éventuels | Les exclure de la base d'acquisition des Éclairs |
| Devise | Garantir la cohérence des montants |
| Statut du paiement | Vérifier que la commande a bien été réglée |
| Statut de préparation | Suivre le cycle opérationnel sans déclencher prématurément les Éclairs |
| Statut « commande prête » | Informer l'application, sans déclencher à lui seul le crédit |
| Statut de récupération effective | Déclencher le traitement Rewards lorsqu'il est confirmé |
| Date et heure de récupération | Horodater le crédit et l'historique |
| Identifiant de l'événement de récupération | Garantir l'idempotence et empêcher les doubles crédits |
| Informations de remboursement | Corriger les Éclairs si un remboursement total ou partiel intervient |
| Identifiant unique du remboursement | Éviter de traiter plusieurs fois le même remboursement |
| Détail des lignes remboursées et montants remboursés | Recalculer précisément la base éligible après remboursement |
| Date et heure du remboursement | Assurer la traçabilité et le rapprochement |

Les champs exacts doivent être rapprochés des modèles de données existants. Il ne faut pas créer artificiellement des champs en double si les informations sont déjà disponibles dans Break Eat.

## 28.5 Règles de traitement des événements transmis

- Chaque commande doit avoir un identifiant unique et stable.
- Chaque événement transmis doit pouvoir être identifié de manière unique.
- Break Eat doit traiter les événements de manière idempotente : recevoir deux fois le même événement ne doit jamais doubler un crédit, une correction ou une contribution.
- Les événements peuvent arriver en retard ou dans un ordre différent ; Break Eat doit vérifier la cohérence des statuts avant toute écriture Rewards.
- Le paiement confirmé ne vaut pas confirmation de retrait.
- Le statut « prête » ne vaut pas confirmation de retrait.
- Seul un événement fiable de récupération effective peut déclencher le crédit.
- Les remboursements doivent être transmis avec leur identifiant et leur détail, afin de générer une écriture corrective liée à la commande initiale.
- Toute écriture de fidélité est exécutée côté serveur Break Eat et enregistrée dans le journal Rewards.
- Flex ne doit jamais transmettre une instruction du type « créditer directement X Éclairs » comme source d'autorité. Break Eat recalcule lui-même le montant à partir des données de commande et des règles Rewards publiées.

## 28.6 Contrat d'intégration et sécurité

Avant développement, l'équipe doit identifier le mécanisme actuellement utilisé par Flex pour faire remonter les commandes sur Break Eat et privilégier sa réutilisation si elle est fiable et adaptée.

Le contrat d'intégration doit préciser :
- le format des événements ;
- les identifiants stables ;
- les champs obligatoires et facultatifs ;
- les statuts autorisés et leur signification ;
- les règles de répétition et de rejeu ;
- les réponses attendues par Flex ;
- les erreurs et tentatives de nouvelle livraison ;
- l'authentification entre les systèmes ;
- la signature ou un mécanisme équivalent de vérification d'origine ;
- la journalisation et la surveillance des événements non traités.

Les événements doivent être authentifiés et validés côté serveur. Un client mobile ne doit pas pouvoir simuler un événement de récupération ou de remboursement.

## 28.7 Points d'audit obligatoires avant implémentation

Claude Code doit vérifier dans le code et la base existants :

1. Où les comptes supporters sont créés et quel identifiant stable les relie aux commandes.
2. Où les commandes remontées par Flex sont enregistrées dans Break Eat.
3. Quel système détient la source de vérité du statut « commande récupérée ».
4. Si la récupération est confirmée par une action du personnel, un scan, une validation de commande ou un autre mécanisme.
5. Comment les événements de changement de statut sont transmis.
6. Comment les remboursements Stripe ou autres remboursements sont enregistrés puis remontés.
7. Si les lignes de commande conservent le détail des produits, quantités, prix TTC et remises.
8. Si les frais non-F&B et les paiements par récompense peuvent être distingués.
9. Si les événements transmis disposent déjà d'identifiants uniques et de mécanismes anti-doublons.
10. Quelles tables et fonctions Break Eat doivent être réutilisées pour éviter toute duplication.

Le rapport d'audit doit identifier explicitement les données déjà disponibles, les données manquantes et les adaptations minimales nécessaires dans Flex ou Break Eat.

## 28.8 Tests d'intégration Break Eat / Flex

Les scénarios suivants doivent être testés avant mise en production :

- Une commande Click & Collect payée remonte correctement dans Break Eat avec le bon supporter, club et buvette.
- Une commande payée mais non récupérée ne génère aucun Éclair.
- Une commande prête mais non récupérée ne génère aucun Éclair.
- Une commande récupérée déclenche un seul crédit Rewards.
- Le rejeu du même événement de récupération ne double pas le crédit.
- Une commande de caisse classique ne déclenche aucun crédit Rewards.
- Les produits non-F&B et frais non-F&B sont exclus de la base d'acquisition.
- Les remises sont correctement prises en compte.
- Les frais Stripe ne réduisent pas le nombre d'Éclairs.
- Un remboursement total ou partiel transmis par Flex déclenche une correction adéquate dans Break Eat.
- Le rejeu d'un événement de remboursement ne crée pas une deuxième correction.
- Un événement invalide ou non authentifié est rejeté et journalisé.
- Une panne temporaire de communication ne provoque ni perte d'événement ni double crédit après reprise.

## 28.9 Consigne impérative de périmètre

**Ne pas développer Break Eat Rewards dans Flex.**

Le développement de Rewards doit être effectué dans l'application et le backend Break Eat. Flex doit uniquement fournir les données opérationnelles nécessaires à Break Eat par l'intégration existante ou par une extension limitée de celle-ci.

Le supporter utilise un seul compte Break Eat. Son portefeuille, ses Éclairs, ses niveaux et ses récompenses restent dans Break Eat. La fidélité doit continuer à fonctionner indépendamment de l'interface et de la logique interne de Flex, sous réserve que Break Eat reçoive les événements opérationnels nécessaires.
