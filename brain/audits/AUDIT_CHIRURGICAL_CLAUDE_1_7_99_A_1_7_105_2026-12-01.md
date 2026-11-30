# Audit chirurgical — développements Claude Code 1.7.99 à 1.7.105

**Date de l’audit :** 1 décembre 2026  
**Dépôt :** `C:\dev\breakeat-admin`  
**Révision examinée :** `5019d28` — 1.7.105  
**Périmètre :** correctifs Flaix remontés par Codex ; sport/ligue et blasons ; dépôt et traitement d’images ; changements mobiles des événements à venir et favoris.  
**Intervention :** revue de code et validations locales. Aucun code applicatif modifié. Aucun stress-test contre Flaix. Le dépôt d’images n’est pas branché à un compartiment réel dans cet environnement.

## Verdict général

Les correctifs Flaix demandés dans la revue précédente sont bien réalisés et leurs scénarios ciblés passent. Le lot améliore aussi le choix des blasons, prépare un dépôt d’images contrôlé et adapte deux zones de l’application mobile.

Je ne validerais toutefois pas encore le nouveau dépôt d’images pour mise en service : **la vérification du fichier sur le serveur accepte un faux JPEG de 12 octets**, et le contrôle du rôle de gestion du club intervient après que le fichier multipart a été chargé en mémoire. J’ai reproduit le premier cas directement contre le service et observé un objet déclaré déposé. J’ai aussi relevé une incohérence possible entre le sport et la ligue sélectionnés, ainsi qu’une course pouvant écraser un blason manuel.

## 1. Correctifs demandés dans la revue Flaix précédente

| Point signalé | Vérification sur 1.7.102–1.7.105 | Verdict |
|---|---|---|
| File d’appels sans limite et délai ignorant l’attente | File plafonnée à 500 par défaut, attente maximale de 5 s ; saturation refusée avec `FileSaturee`. Le plafond et les délais sont configurables dans les limites prévues. Le délai réseau commence après obtention d’une place : durée maximale normale d’environ 10 s. | Corrigé. L’annulation quand le téléphone abandonne reste absente, mais l’attente est maintenant bornée. |
| Avertissement de retard sur un lot simplement plein | Le service compte les commandes dues et n’écrit « EN RETARD » que si le nombre dépasse `PAR_TOUR`. | Corrigé. |
| 200 Live Activities en échec qui empêchent les suivantes d’être examinées | Les échecs APNs reçoivent une pause exponentielle de 15 s, plafonnée à 5 min ; le test place 205 échecs avant une activité saine. | Corrigé pour le processus actif ; la pause est en mémoire et repart à zéro au redémarrage. |
| Index de parcours des activités | Migration `20261130d_index_live_activities_flaix` : index `(status, id)`. | Corrigé ; migration appliquée sur la base de test. |
| Plafond décrit comme global alors qu’il était par processus, import des matchs hors limite | La portée « par instance » et l’import des matchs hors plafond sont documentés. | Limite explicitée et acceptée ; le plafond n’est pas distribué entre réplicas. |

La capacité reste un calcul, pas une mesure : 300 vérifications par tour de 15 s donnent au plus 20/s par instance si les tours terminent à temps. **Aucun test de charge ni quota Flaix n’a été mesuré**. Pour 1 000 à 5 000 commandes actives, les garanties de délai annoncées restent à confirmer avec Flaix et sur une recette autorisée.

## 2. Sport, ligue et sélection des blasons — 1.7.100

L’ajout de `Organization.sport` et `Organization.ligue`, leur saisie dans les deux consoles, le filtrage par sport et la complétion des matchs à venir sont cohérents dans les cas couverts. Le scénario du blason de hockey « Rouen » écarté pour un club de football est bien représenté dans les tests unitaires. Les trois tests d’intégration de la bibliothèque de blasons passent.

### P2 — Le sport et la ligue peuvent se contredire et la ligue gagne quand même

Dans les deux interfaces, modifier le sport ne vide pas automatiquement la ligue saisie précédemment. Côté serveur, `trouverBlason` accepte d’abord un candidat de la ligue exacte, avant d’examiner le sport. Exemple : `sport = Hockey sur glace`, `ligue = Ligue 1` sélectionnera un candidat de Ligue 1, même s’il joue au football. Le DTO accepte aussi ces deux champs indépendamment.

**À faire :** effacer ou faire revalider la ligue quand le sport change, puis ajouter une validation serveur de cohérence ou faire du sport une contrainte prioritaire. Ajouter un test avec une paire contradictoire.

### P2 — Complétion des blasons : écriture concurrente non conditionnelle

`completerLesBlasons` lit les matchs dont `opponentLogoUrl` est nul, calcule le logo, puis fait un `update` par identifiant sans re-vérifier que le champ est toujours nul. Si un gestionnaire pose un logo manuel entre la lecture et l’écriture, la complétion automatique peut le remplacer.

**À faire :** effectuer une mise à jour conditionnelle (`where: { id, opponentLogoUrl: null }`) et compter uniquement les lignes réellement modifiées. Un logo déjà erroné ou d’un autre sport n’est par ailleurs pas corrigé automatiquement ; il faut le retirer manuellement pour relancer la complétion. Cette limite est reconnue dans le compte rendu du lot.

La complétion est lancée en arrière-plan après la mise à jour du sport/de la ligue et parcourt les matchs futurs sans pagination. Cela convient à un catalogue limité, mais mérite une mesure si le nombre de matchs augmente.

## 3. Dépôt d’images — 1.7.101 et traitement des logos — 1.7.103

La structure est bonne sur plusieurs points : JWT obligatoire, rôle vérifié en base avant l’envoi au stockage, usage limité à photo/logo, taille multipart bornée à 5 Mo, dimensions et proportions contrôlées, type MIME déterminé côté serveur, nom fondé sur le contenu, et stockage inactif quand la configuration manque. Le recadrage et la compression sont faits côté console ; le logo peut être détouré et rogné.

### P1 — Le contrôle d’accès du club arrive après la mise en mémoire du fichier

`FileInterceptor` reçoit et garde le multipart en mémoire avant l’appel à `ImagesService.deposer`. Le rôle `ORG_ADMIN`/`MANAGER` ou `SUPER_ADMIN` n’est vérifié qu’ensuite dans le service. Un utilisateur connecté sans accès au club peut donc envoyer jusqu’à 5 Mo et faire allouer le buffer avant de recevoir le 403. La limite globale par IP est volontairement très haute pour les stades, et il n’y a pas de limite propre à cet endpoint par compte.

**À faire avant d’activer l’upload :** déplacer la vérification d’appartenance et de rôle dans un garde exécuté avant l’intercepteur ; ajouter une limite de fréquence adaptée aux dépôts. Conserver la limite stricte de taille.

### P2 — L’en-tête JPEG suffit à faire accepter un fichier invalide

`lireJpeg` lit les dimensions d’un segment SOF sans vérifier que la longueur déclarée du segment contient les champs de dimensions. J’ai construit un buffer de **12 octets** commençant par `FF D8 FF C0`, déclarant un segment de longueur 2, puis plaçant des dimensions 512 × 512 aux positions lues par le parseur. `lireImage` l’a reconnu comme JPEG et `ImagesService.deposer` l’a envoyé au dépôt avec une URL publique `.jpg`.

Le navigateur normal ne fabriquera probablement pas ce fichier depuis le sélecteur, mais un appel direct authentifié à l’API suffit. Les vérifications PNG/WebP reposent elles aussi essentiellement sur leur signature et leurs dimensions, pas sur l’intégrité complète du flux.

**À faire :** vérifier les longueurs et limites de chaque bloc pour les formats acceptés, puis valider le décodage complet avec un décodeur maintenu adapté au serveur. Ajouter des tests de fichiers tronqués, longueurs incohérentes et contenu non décodable ; tous doivent être rejetés avant l’envoi S3.

### P2 — Le stockage réel et l’accès public ne sont pas validés

`disponible` signifie que les dépendances et l’adresse publique sont configurées ; ce contrôle ne vérifie ni les droits d’écriture S3/R2, ni la lecture publique de l’objet. Les tests utilisent un dépôt simulé. Le changelog précise que le bouton reste éteint jusqu’à la création du compartiment.

**À faire avant ouverture :** essai complet en recette — upload, lecture anonyme depuis l’URL, `Content-Type`, cache, taille et suppression/renouvellement des clés. Aucun upload R2/S3 réel n’a été testé ici.

### Limites du détourage

Le détourage retire la couleur dominante reliée au bord. Il est testé sur des pixels synthétiques, pas sur le rendu de vrais fichiers dans les deux navigateurs de console. Un logo dont une partie de la forme touche le fond de bord peut perdre ses pixels ; un PNG entièrement transparent peut aussi aboutir à une image vide plutôt qu’à une erreur explicite. À vérifier sur des logos réels avant généralisation.

## 4. Mobile — blasons et lieux de l’accueil, favoris — 1.7.104 et 1.7.105

Le changement 1.7.104 applique le blason sans rond dans « À ne pas manquer » et améliore le contraste du nom du lieu avec l’orange foncé. Le changement 1.7.105 conserve la forme des photos dans les favoris et élargit la tuile. Le calcul du cadre limite les photos entre 3:4 et 16:10, puis les contient entières au-delà.

### P3 — Le mode sans rond garde un rond sur le repli en initiales

Dans `VignetteEvenement`, la branche `sansRond` ne s’applique que lorsqu’un logo est présent. Si l’adversaire n’a pas de logo ou si le chargement échoue, le repli final réutilise le conteneur circulaire bordé. Le commentaire annonce des initiales sans rond, mais le rendu conserve le cercle. À harmoniser si la proposition visuelle doit s’appliquer aussi au repli.

### P3 — Favori vide tant que la mesure réseau échoue

`ImageDeFavori` attend `Image.getSize` avant de dessiner une photo ; si la lecture échoue, la valeur `null` déclenche le cadre photo par défaut mais l’image distante peut rester vide, sans initiales de repli ni gestion `onError`. Sur réseau lent, la tuile peut aussi afficher temporairement un bloc vide de 46 × 46.

**À faire :** prévoir un placeholder stable pendant la mesure et un repli explicite en cas d’échec de chargement. Les vues web ont été vérifiées par Claude, mais aucun appareil iOS ou Android n’a été utilisé dans cette revue.

## Tests et validations exécutés

- Backend : **94 suites, 1 304 tests réussis**.
- Admin : **47/47** ; back-office : **38/38** ; mobile après le commit 1.7.105 : **28 suites, 238/238**.
- Intégration Flaix sur PostgreSQL 18 jetable : **21/21**, dont 205 activités APNs en échec avant une activité saine.
- Intégration blasons sur PostgreSQL 18 jetable : **3/3**.
- Les **75 migrations** ont été appliquées aux bases temporaires ; elles ont été supprimées à la fin. Le PostgreSQL préexistant n’a pas été modifié.
- Typage et lint de tout le workspace : réussis ; après le commit 1.7.105, mobile test, typecheck et lint relancés avec succès.
- Le scénario faux JPEG de 12 octets a été reproduit avec le parseur puis jusqu’à l’appel simulé au dépôt d’images.
- Aucun test de charge Flaix, aucun dépôt réel S3/R2, aucun essai iOS/Android sur téléphone.

## Priorités recommandées

1. **Avant d’activer les dépôts :** autoriser le club avant le buffering multipart et rejeter réellement les images malformées.
2. Corriger la cohérence sport/ligue et rendre la complétion de blason conditionnelle au fait que le logo est encore vide.
3. Vérifier les derniers détails visuels sur téléphone et ajouter un état de repli pour une image de favori qui ne charge pas.
4. Garder les quotas Flaix inchangés tant qu’un débit de recette n’a pas été accordé et mesuré.

## Conclusion

**Les cinq correctifs Flaix demandés sont confirmés ; le lot 1.7.100–1.7.105 est bien couvert par des tests ciblés et les contrôles du workspace passent.** Deux défauts concrets empêchent néanmoins de considérer le nouveau dépôt d’images comme prêt à activer : les permissions sont contrôlées après lecture du corps multipart, et un faux JPEG est accepté. Le système de blasons a besoin d’une validation croisée sport/ligue, et d’une écriture qui protège un logo manuel posé au même moment.
