# Vérification chirurgicale — images et Cloudflare R2

**Date :** 1 décembre 2026  
**Version en production vérifiée :** commit `ac0910f` (1.7.108)  
**HEAD du dépôt :** `ca8507e`, publication documentaire seulement après `ac0910f`  
**Périmètre :** état réel de R2, pipeline d’image, garde-fous du dépôt, cache et effet attendu sur le chargement.  
**Aucun secret n’a été affiché ou copié. Aucun profil de club n’a été modifié.**

## Résultat

**Le backend en production accède bien à R2.** J’ai interrogé `GET /health` puis `GET /ready` sur l’API Railway documentée par le dépôt. `/health` indique `ok` et le commit `ac0910f`. `/ready` répond `pret` et son bloc `stockageImages` indique :

- stockage configuré : oui ;
- écriture dans R2 : réussie ;
- lecture publique de l’objet écrit : réussie ;
- variables manquantes : aucune.

Ce contrôle est effectué par le backend de production avec ses propres identifiants : il écrit un petit objet de diagnostic puis le relit via l’adresse publique destinée aux téléphones. C’est une vérification réelle du chemin **backend → R2 → lecture publique**, et non un test simulé.

## Correctifs du rapport précédent

Les corrections livrées en `1.7.108` sont présentes dans le code examiné : rejet des cas JPEG SOS/WebP précédemment reproduits, filtrage sport avant déduction de ligue, validation avant libération du slug archivé, et plafonds serveur ramenés à 2000 px pour une photo et 1024 px pour un logo. La note de réponse de Claude donne les mêmes conclusions.

J’ai relancé les suites ciblées :

- lecture d’image, service de dépôt, état R2, blasons et back-office : **5 suites, 88 tests réussis** ;
- typecheck backend : réussi.

## Ce que le pipeline apporte au poids des images

La console redessine l’image avant envoi : photo de lieu en JPEG, recadrée et plafonnée à **1600 px**; logo en PNG, plafonné à **512 px**. Le serveur accepte au maximum **2000 px** pour une photo et **1024 px** pour un logo, donc un appel direct ne peut plus envoyer des images de plusieurs milliers de pixels comme avant.

Le stockage écrit le type MIME et `Cache-Control: public, max-age=31536000, immutable`. Les clés incluent une empreinte du contenu. Cela permet aux appareils et aux caches intermédiaires de réutiliser une image inchangée sans la retélécharger à chaque fois. Le test de production confirme la lecture publique, mais **je n’ai pas encore contrôlé les en-têtes HTTP d’un objet image lui-même**.

Pour donner un ordre de grandeur, passer d’une photo téléphone de 4032 × 3024 à une sortie 1600 × 1000 représente environ **7,6 fois moins de pixels** à décoder. C’est un exemple géométrique, pas une mesure de vos fichiers : le poids JPEG réel dépend de la photo et de la qualité d’encodage. Une image mieux dimensionnée peut donc réduire transfert et mémoire de décodage, surtout sur un appareil modeste ou un réseau saturé.

## Ce que je n’ai pas pu vérifier de bout en bout

Le test de disponibilité R2 écrit et relit un **fichier texte de diagnostic**, pas une photo de club. L’environnement local du dépôt ne contient pas les variables R2; elles sont présentes côté production. Pour ne pas utiliser de session ou de compte admin en production sans avoir de jeton explicitement prévu pour un test, je n’ai pas posté une image dans un club réel.

Restent donc à vérifier avec un compte admin et un club de test : sélection d’un vrai fichier dans la console, recadrage/aperçu, POST authentifié, présence d’un objet image dans R2 avec le bon `Content-Type` et `Cache-Control`, puis affichage sur iOS/Android. Il faudrait aussi vérifier que le cache public/CDN renvoie effectivement les bons en-têtes pour l’objet image.

Les images qui sont déjà stockées ailleurs ou référencées par URL externe ne sont pas automatiquement converties. Le démarrage global de l’app n’a pas été mesuré et la configuration d’images ne réduit pas, à elle seule, le bundle, les appels API ou la charge de la base.

## Avis sur l’ouverture et l’affluence

**Oui : pour les nouvelles images déposées par ce parcours, l’application a de bonnes chances d’afficher des fichiers moins volumineux et moins coûteux à décoder.** R2 fonctionne côté production, et le cache immuable est correctement demandé à l’écriture. C’est un gain concret pour le trafic d’images et la robustesse de leur hébergement.

**Je ne peux pas quantifier le gain de vitesse de l’application ni garantir son comportement en stade** sans mesure avant/après sur des appareils réels : poids transféré, cache froid puis chaud, délai jusqu’à l’image visible, et essais sur réseau dégradé. Je n’ai pas non plus exécuté un test de charge de l’API.

## Petit point d’exploitation

Le contrôle de disponibilité écrit un fichier `diagnostic/demarrage-<date>.txt` à chaque démarrage. C’est pratique et le volume est infime, mais ces objets ne sont pas supprimés. Une règle de cycle de vie R2 sur le préfixe `diagnostic/` ou un nettoyage périodique éviterait leur accumulation à long terme.

## Prochaine vérification utile

Faire un dépôt contrôlé avec une photo et un logo de test, sans sauvegarder les URL sur le profil d’un club réel, puis relever taille source/sortie, statut du POST, dimensions, type MIME, `Cache-Control`, temps de réponse et résultat d’affichage dans l’app. Après cela, comparer le chargement avec cache froid/chaud sur réseau Wi-Fi puis réseau limité. Cette mesure dira combien l’image est réellement allégée et combien de temps d’affichage est gagné.
