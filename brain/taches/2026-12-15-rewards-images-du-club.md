# 15/12/2026 — Rewards : blasons sur la frise, images du club (1.7.168)

- **Date :** 15/12/2026
- **Agent / développeur :** Claude (Claude Code), pour Rémi
- **Commit(s) :** voir `CHANGELOG.md` [1.7.168]
- **Bug / décision liés :** ADR-0029 (et ADR-0027, ADR-0023)
- **Statut :** TERMINÉ — en ligne (Railway `483cd10`, CI verte) ; app publiée à distance le 15/12 sur accord de Rémi

## Demande
Rémi, cinq points sur Rewards : retirer « Mes blasons » (ils sont sur la barre
d'étapes), fond de la carte de collection choisi par le club (et sur le résumé
VOLT CLUB), défis en blocs d'image « comme Winamax » qu'on touche pour voir les
missions, éclair jaune dans « Tes récompenses », pastille des Éclairs sans carré
blanc sur le calendrier du lieu. Captures de l'app en local montrées, puis
« Oui, code-la » pour le serveur et la console.

## Ce qui a été fait
- App : blasons sur les crans de la frise ; éclair jaune des paliers ; pastille
  du calendrier sans fond, chiffres blancs, décalée ; `FondCollection` (image +
  voile sombre) sur l'entrée VOLT CLUB et l'en-tête de l'album ; `DefiVolt` en
  bloc d'image qui déplie ses missions.
- Serveur : `RewardsProgramme.fondCollectionUrl`, `VoltDefi.imageUrl` (migration
  `20261215b_images_volt_club`) ; `PUT …/volt-club/fond` ; l'image d'un défi dans
  `PUT …/volt-club/defis` ; https seulement ; les deux rendus au client et à la console.
- Console : carte « Le fond de ta collection » (aperçu au format de l'app,
  adresse, dépôt d'une photo enregistrée tout de suite, Retirer le fond) ;
  dans chaque défi, l'image du bloc (aperçu, adresse, dépôt, Retirer l'image).

## Tests lancés
Serveur 1487 / 118 suites ; intégration 280 / 36 sur PostgreSQL 18 (toutes les
migrations rejouées ; nouveau test : fond et images posés, relus par le client
et la console, autre lieu sans fond, adresse non https refusée sans rien
remplacer, gérant d'un autre club refusé, fond retiré) ; app 380 / 49 ; console
70 / 9 ; typage et lint des trois. Vrai rendu de l'app (build web, faux serveur)
et de la console (`next dev`, faux serveur) : captures montrées à Rémi.

## Pas vérifié
- iPhone et Android (rendu web seulement) ; la capture Winamax de Rémi n'était
  pas encore arrivée — les blocs suivent sa description.
- Un vrai dépôt d'image (le stockage S3 n'est pas branché en local) : le
  chemin « adresse » est vérifié, le dépôt réutilise celui de la photo du lieu.

## Déploiement
Commit `483cd10` sur `main` : Railway le sert (`/health`), migration
`20261215b_images_volt_club` appliquée, CI verte. Mise à jour à distance publiée
le 15/12 (accord de Rémi) : 1.1.6 `f1fc590c`, 1.1.5 `af736bda`, `1.1.4 · ios` `7cf2a10c`, `1.1.3 · android` `af906dea`.
Voir `CHANGELOG.md` [1.7.168].
