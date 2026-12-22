# ADR-0033 — Les lieux d'essai : un réglage par lieu, avec une date de passage en réel

- **Date** : 22/12/2026
- **Statut** : acceptée (Rémi, « ok », puis « mets tout en ligne »)
- **Remplace** : la liste de NOMS écrite dans `common/helpers/lieux-d-essai.ts` (14/12, 1.7.165–1.7.166)

## Contexte

Les commandes de test ne doivent compter dans aucun chiffre. Depuis le 14/12,
un lieu d'essai était reconnu à son nom, écrit dans le code (« Marie-Marvingt »,
« Le Mans FC », « Marcel-Michelin »). Le 22/12, Rémi demande depuis quand et
quels lieux comptent. Deux défauts :

1. « Les Tigres de miami » (un essai, Flaix l'appelle « Stade Marcel -
   Michelin ») n'était pas dans la liste : ses commandes de test comptaient.
2. Le Mans FC va passer en réel. Retirer son nom de la liste aurait fait
   compter d'un coup toutes ses commandes de test de décembre.

## Décision

- Deux colonnes sur `Venue` : `lieuDEssai` (booléen) et `essaiJusquAu` (date).
- `lieuDEssai` sans date : rien de ce qui s'y commande ne compte.
- Avec une date : seules les commandes passées AVANT sont écartées
  (« passé en réel »). Commande BreakEat : `createdAt` ; Flaix : `passeeLe`.
- Réglé par le **super admin seul**, au back-office (page du club, carte
  « Lieu réel ou lieu d'essai »). La console des clubs ne le voit pas.
- La migration reprend les lieux de l'ancienne liste **plus les Tigres**.
- Un repère Flaix porté par deux lieux d'essai aux dates différentes : la date
  la plus prudente l'emporte (« encore à l'essai » d'abord, sinon la plus
  tardive) — audit du 22/12.
- Rien n'est effacé : le réglage se lit à chaque calcul et se défait.

## Conséquences

- Les commandes de test des Tigres sortent du chiffre d'affaires à la mise en
  ligne (changement voulu des chiffres, dit à Rémi).
- Le jour où Le Mans FC ouvre pour de vrai : « Passer en réel maintenant ».
- Supprimer un club ne sert pas à sortir des essais des chiffres : ses ventes
  Flaix restent comptées dans le total de la plateforme (elles ne s'effacent
  avec aucun geste) — utiliser ce réglage.
