# Rewards — ce que rend le programme Kingdom de Burger King, et ce que ça donne pour BreakEat (06/12/2026)

> Demande de Rémi (06/12) : reprendre les prix réels chez Burger King, les
> produits débloqués à chaque palier Kingdom, la conversion euros → couronnes,
> et en tirer le pourcentage que Burger King rend à ses clients et sa méthode ;
> puis comparer avec notre barème (Éclairs). Étude à lire avec
> `AUDIT_PHASE_0.md` § 6 (économie) et § 4.4 (le chemin).
>
> **Décision de Rémi après cette étude (06/12)** : « on part sur la dépense avec
> la frise, quand il veut » — les Éclairs se dépensent, comme les couronnes
> (ADR-0021, point 4 bis). Les seuils du § 5 (chemin) sont remplacés par des
> paliers : 200 café ou eau, 300 soda, 400 frites ou gaufre, 500 hot-dog ou
> bière, 1 000 menu (≈ 10–12 % rendu, le haut un peu plus généreux).

## 1. Les règles de Kingdom (sources officielles)

Lues sur [la page du programme](https://www.burgerking.fr/page/programme-de-fidelite-kingdom)
et [les CGU fidélité](https://www.burgerking.fr/page/cgu-fidelite) (mises à jour le 20/10/2026) :

- **1 € TTC = 2 couronnes**, sans minimum. Rien sur les produits en promotion,
  les menus locaux, la livraison par agrégateur, ni une commande non identifiée.
  Plafond : 3 commandes ou 150 € par jour, 1 000 couronnes par compte.
- **7 paliers** : 40, 80, 120, 135, 150, 200, 240 couronnes. Chaque palier
  donne le choix entre plusieurs produits d'une même gamme.
- **Les couronnes se dépensent** : elles sont débitées quand le client prend
  son avantage (CGU 2.4). Un avantage par commande, deux par jour. Le client
  choisit : prendre un petit avantage tout de suite, ou cumuler pour un gros.
- **Elles expirent** 6 mois après la dernière commande identifiée (prolongeable
  sur demande ; rappel 30 jours avant). Perdues à la fermeture du compte.
- Extras : 40 couronnes à l'anniversaire, −10 % sur la première commande, des
  offres « double couronnes » ponctuelles. Un remboursement reprend les couronnes.

## 2. Ce que vaut chaque palier

Prix publics en restaurant, relevés en ligne : ils changent d'un restaurant à
l'autre, Burger King ne publie pas de prix national. Sources :
[lacartefr.com](https://lacartefr.com/burger-king-carte-prix/) (relevé du 04/10/2026, site officiel et restaurant),
[barometredesprix.fr](https://www.barometredesprix.fr/cuisine-et-resto/prix-menu-chez-burger-king/) (21/04/2026),
[frmenus.com](https://frmenus.com/burger-king-menu/) (décembre 2026, prix Deliveroo Paris 8e, donc plus chers).
La « valeur retenue » est un prix de restaurant typique du palier.

| Palier | Il faut dépenser | Exemples de produits (prix relevés) | Valeur retenue | **Rendu** | Fourchette |
|---|---|---|---|---|---|
| 40 — Petits plaisirs | 20 € | Cheeseburger 3,49 · 6 Onion Rings 3,49 · frites moyennes 2,99 · 4 Nuggets 2,99 · Hamburger 1,90–2,99 · café, soda 25 cl | 3,00 € | **15 %** | 9,5 – 17,5 % |
| 80 — Snacks & desserts | 40 € | Grande frite 3,49 · 6 Nuggets 3,99 · King Sundae 2,99 · soda 50 cl ≈ 2,50–3,00 · King Fusion, Ice Burger | 3,75 € | **9 %** | 7,5 – 11 % |
| 120 — Burgers classiques | 60 € | Smoky Chicken (7,10 en livraison) · King Bacon · Wrap Chicken Louisiane (7,60 en livraison) | 6,25 € | **10 %** | 9 – 12 % |
| 135 — Burgers premium | 67,50 € | Whopper 5,20–5,99 · Big King 5,49 · Steakhouse 6,99 · Chicken Louisiane Steakhouse (9,00 en livraison) | 7,00 € | **10 %** | 8 – 13 % |
| 150 — Menus classiques | 75 € | Menu Whopper 7,70–9,99 · Menu Big King (9,60 en livraison) · Menu Smoky Chicken (10,10 en livraison) · Menu 7 Nuggets | 9,50 € | **13 %** | 10 – 14,5 % |
| 200 — Menus premium | 100 € | Menu Steakhouse 10,99 · Menu Chicken Louisiane Steakhouse (11,40 en livraison) · King Box 20 Nuggets | 11,50 € | **11,5 %** | 10 – 13 % |
| 240 — Festin du King | 120 € | Menu Double Whopper 11,99 · menus King Size Master (burger seul 12,80–18,10 en livraison) | 14,50 € | **12 %** | 10 – 14 % |

**Une couronne vaut 4,5 à 7,5 centimes** de produit (le rendu du palier ÷ 2
couronnes par euro : 7,5 au premier palier, 4,5 au deuxième, 6 au dernier).

## 3. Comment Burger King calcule

1. **Le client récupère environ 10 à 12 % de ce qu'il dépense, au prix de
   vente**, quel que soit le palier choisi. Le premier palier est le plus
   généreux (15 %) : un premier cadeau arrive vite (20 € dépensés, deux ou trois
   passages), et c'est lui qui crée l'habitude.
2. **Le coût réel est bien plus bas.** Un produit offert coûte à l'enseigne
   ses matières et son emballage, pas son prix de vente. *Estimation, non
   sourcée* : 25 à 35 % du prix de vente dans la restauration rapide. Donc
   **3 à 4 % du chiffre d'affaires** pour un client qui utilise tout.
3. **Une partie n'est jamais utilisée** (expiration à 6 mois, clients qui
   s'arrêtent avant un palier) : le coût moyen réel est encore en dessous.
4. **Les couronnes se dépensent**, ce qui pousse à revenir : on garde un
   solde qu'on a peur de perdre, on vise le palier suivant.
5. **Pas de couronnes sur ce qui est déjà en promotion** : on ne cumule pas
   deux remises.

## 4. Notre barème actuel, à la même aune

Barème par défaut : **10 Éclairs par euro**. Le chemin de l'audit (§ 4.4) :

| Étape | Total d'Éclairs | Dépense cumulée | Produit (prix buvette) | Matchs à 12 € |
|---|---|---|---|---|
| 1 | 500 | 50 € | Café 2 € | 4 |
| 2 | 1 200 | 120 € | Canette 3 € | 10 |
| 3 | 2 000 | 200 € | Bière 6 € | 17 |
| 4 | 3 000 | 300 € | Hot-dog 5 € | 25 |
| 5 | 4 500 | 450 € | Menu 12 € | 38 |

- **Sur tout le chemin : 28 € de produits pour 450 € dépensés, 6,2 %.** C'est
  la moitié de Burger King. Le chemin ne dépense rien (chaque étape s'ajoute
  aux précédentes) : c'est le total des produits qu'il faut comparer à la
  dépense.
- **Le premier cadeau arrive au 4ᵉ match** (Burger King : 20 €, deux ou trois passages).
- **Le bout du chemin (38 matchs) dépasse une saison** (environ 25 matchs à
  domicile en hockey) : la plupart des supporters ne verront jamais le menu.
- L'ancienne hypothèse de l'audit (§ 6 : 1 000 Éclairs = 1 €, soit 1 % rendu)
  est encore cinq fois moins généreuse que ce chemin, et dix fois moins que
  Burger King.

## 5. Proposition : un chemin calé sur Burger King

Même barème (10 Éclairs par euro : de gros chiffres, « +120 Éclairs » après
un match), mais des seuils resserrés pour que **tout le chemin se parcoure en
une saison** et rende environ **10–11 %** au prix public :

| Étape | Total d'Éclairs | Dépense cumulée | Produit | Matchs à 12 € | Rendu cumulé |
|---|---|---|---|---|---|
| 1 | 200 | 20 € | Café ou eau (2 €) | 2 | 10 % |
| 2 | 500 | 50 € | Soda (3 €) | 5 | 10 % |
| 3 | 900 | 90 € | Frites ou dessert (4 €) | 8 | 10 % |
| 4 | 1 400 | 140 € | Bière (6 €) | 12 | 10,7 % |
| 5 | 2 000 | 200 € | Hot-dog (5 €) | 17 | 10 % |
| 6 | 2 800 | 280 € | Menu (12 €) | 24 | 11,4 % |

- **Coût réel pour la buvette** (estimation, matières à 25–35 % du prix) :
  **≈ 3 %** du chiffre d'affaires des clients qui vont au bout, moins avec
  ceux qui s'arrêtent ou ne viennent pas réclamer. Comparable à Burger King.
- Puis **un nouveau tour** (décision du 05/12) pour les plus fidèles.
- Le **premier cadeau dès le 2ᵉ match** : c'est lui qui fait revenir.
- Le club garde la main (tout est personnalisable) ; Break Eat valide qu'un
  chemin reste entre ~8 et ~12 % au prix public.

## 6. Ce que Burger King fait et que nous ne faisons pas (encore)

| Burger King | BreakEat V1 | À décider |
|---|---|---|
| Couronnes **dépensées** | Éclairs **jamais dépensés** (chemin) | Garder le chemin (décision du 05/12), ou passer au modèle Kingdom |
| Expiration à 6 mois | Remise à zéro chaque saison | — |
| Plusieurs produits au choix par palier | Un produit par étape | Proposer 2–3 produits par étape (gamme), comme Kingdom |
| Pas de points sur les promotions | Points sur le total TTC Flaix | Aucun moyen de savoir ce qui est en promotion chez Flaix (V2) |
| Anniversaire, bienvenue, « double couronnes » | — | Plus tard (campagnes, audit § 8) |
| Carte avec QR code pour s'identifier | QR code seulement pour remettre une récompense | — |
